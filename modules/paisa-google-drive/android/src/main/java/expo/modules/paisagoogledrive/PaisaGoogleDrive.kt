
package expo.modules.paisagoogledrive

import android.accounts.Account
import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.activity.result.ActivityResult
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.auth.api.identity.RevokeAccessRequest
import com.google.android.gms.common.api.Scope
import com.google.android.gms.tasks.Task
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.CancellationException
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.suspendCancellableCoroutine

private const val AUTHORIZATION_REQUEST = "google_drive_authorization"

private class GoogleAuthorizationContract :
  AppContextActivityResultContract<String, ActivityResult> {

  private val delegate = ActivityResultContracts.StartIntentSenderForResult()
  private var pendingIntent: PendingIntent? = null

  fun prepare(intent: PendingIntent) {
    pendingIntent = intent
  }

  override fun createIntent(context: Context, input: String): Intent {
    if (input != AUTHORIZATION_REQUEST) {
      throw IllegalArgumentException("Unknown Google authorization request.")
    }

    val intent = pendingIntent
      ?: throw IllegalStateException("Google authorization request is unavailable.")

    val request = IntentSenderRequest.Builder(intent.intentSender).build()

    return delegate.createIntent(context, request)
  }

  override fun parseResult(
    input: String,
    resultCode: Int,
    intent: Intent?
  ): ActivityResult {
    return delegate.parseResult(resultCode, intent)
  }
}

class PaisaGoogleDrive : Module() {
  private val driveAppDataScope =
    Scope("https://www.googleapis.com/auth/drive.appdata")

  private var authorizationContract: GoogleAuthorizationContract? = null

  private var authorizationLauncher:
    AppContextActivityResultLauncher<String, ActivityResult>? = null

  override fun definition() = ModuleDefinition {
    Name("PaisaGoogleDrive")

    RegisterActivityContracts {
      val contract = GoogleAuthorizationContract()
      authorizationContract = contract
      authorizationLauncher = registerForActivityResult(contract)
    }

    AsyncFunction("connect") Coroutine { webClientId: String ->
      if (webClientId.isBlank()) {
        throw IllegalArgumentException("Google Web Client ID is missing.")
      }

      val activity = withContext(Dispatchers.Main) {
        appContext.throwingActivity
      }

      val credentialManager = CredentialManager.create(activity)

      val googleIdOption = GetGoogleIdOption.Builder()
        .setServerClientId(webClientId)
        .setFilterByAuthorizedAccounts(false)
        .setAutoSelectEnabled(false)
        .build()

      val request = GetCredentialRequest.Builder()
        .addCredentialOption(googleIdOption)
        .build()

      val credentialResult = withContext(Dispatchers.Main) {
        credentialManager.getCredential(
          context = activity,
          request = request
        )
      }

      val credential = credentialResult.credential as? CustomCredential
        ?: throw IllegalStateException("Unexpected Google credential.")

      if (credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        throw IllegalStateException("Unexpected Google credential type.")
      }

      val googleCredential =
        GoogleIdTokenCredential.createFrom(credential.data)

      val email = googleCredential.id
      val authorizationResult = authorizeDriveAccess(activity)

      if (authorizationResult.accessToken.isNullOrBlank()) {
        throw IllegalStateException("Google Drive authorization returned no access token.")
      }

      mapOf(
        "email" to email,
        "grantedScopes" to authorizationResult.grantedScopes
      )
    }

    val getAccessTokenBlock: suspend () -> String = {
      val activity = withContext(Dispatchers.Main) {
        appContext.throwingActivity
      }

      val result = authorizeDriveAccess(activity)

      result.accessToken
        ?: throw IllegalStateException("Google Drive access token is unavailable.")
    }

    AsyncFunction("getAccessToken") Coroutine getAccessTokenBlock

    val getAccessTokenSilentlyBlock: suspend () -> String = {
      val activity = withContext(Dispatchers.Main) {
        appContext.throwingActivity
      }

      val result = authorizeDriveAccess(
        activity = activity,
        allowResolution = false
      )

      result.accessToken
        ?: throw IllegalStateException("Google Drive access token is unavailable.")
    }

    AsyncFunction("getAccessTokenSilently") Coroutine getAccessTokenSilentlyBlock

    AsyncFunction("disconnect") Coroutine { email: String ->
      if (email.isBlank()) {
        throw IllegalArgumentException("Google account email is missing.")
      }

      val activity = withContext(Dispatchers.Main) {
        appContext.throwingActivity
      }

      val request = RevokeAccessRequest.builder()
        .setAccount(Account(email, "com.google"))
        .setScopes(listOf(driveAppDataScope))
        .build()

      Identity.getAuthorizationClient(activity).revokeAccess(request).awaitResult()

      withContext(Dispatchers.Main) {
        CredentialManager.create(activity).clearCredentialState(
          ClearCredentialStateRequest()
        )
      }

      true
    }
  }

  private suspend fun authorizeDriveAccess(
    activity: Activity,
    allowResolution: Boolean = true
  ): AuthorizationResult {
    val request = AuthorizationRequest.builder()
      .setRequestedScopes(listOf(driveAppDataScope))
      .build()

    val client = Identity.getAuthorizationClient(activity)
    val result = client.authorize(request).awaitResult()

    if (!result.hasResolution()) {
      return result
    }

    if (!allowResolution) {
      throw IllegalStateException(
        "Google Drive permission needs authorization. Open Backup settings to reconnect."
      )
    }

    val pendingIntent = result.pendingIntent
      ?: throw IllegalStateException("Google authorization resolution is unavailable.")

    val contract = authorizationContract
      ?: throw IllegalStateException("Google authorization contract is unavailable.")

    val launcher = authorizationLauncher
      ?: throw IllegalStateException("Google authorization launcher is unavailable.")

    contract.prepare(pendingIntent)

    val activityResult = launcher.launch(AUTHORIZATION_REQUEST)

    if (activityResult.resultCode != Activity.RESULT_OK) {
      throw CancellationException("Google Drive permission was cancelled.")
    }

    val responseIntent = activityResult.data
      ?: throw IllegalStateException("Google authorization returned no result data.")

    return Identity.getAuthorizationClient(activity)
      .getAuthorizationResultFromIntent(responseIntent)
  }

  private suspend fun <T> Task<T>.awaitResult(): T =
    suspendCancellableCoroutine { continuation ->
      addOnCompleteListener { task ->
        if (!continuation.isActive) return@addOnCompleteListener

        if (task.isSuccessful) {
          continuation.resume(task.result)
        } else {
          continuation.resumeWithException(
            task.exception ?: IllegalStateException("Google request failed.")
          )
        }
      }
    }
}
