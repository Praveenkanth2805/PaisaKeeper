
package expo.modules.paisagoogledrive

import android.accounts.Account
import android.app.Activity
import android.content.MutableContextWrapper
import androidx.activity.result.ActivityResultLauncher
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
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import java.util.concurrent.CancellationException

class PaisaGoogleDrive : Module() {
  private val driveAppDataScope =
    Scope("https://www.googleapis.com/auth/drive.appdata")

  private var authorizationLauncher:
    ActivityResultLauncher<IntentSenderRequest>? = null

  private var authorizationContinuation:
    CancellableContinuation<AuthorizationResult>? = null

  override fun definition() = ModuleDefinition {
    Name("PaisaGoogleDrive")

    RegisterActivityContracts {
      authorizationLauncher =
        registerForActivityResult(
          ActivityResultContracts.StartIntentSenderForResult()
        ) { _, result ->
          val continuation = authorizationContinuation
          authorizationContinuation = null

          if (continuation == null || !continuation.isActive) {
            return@registerForActivityResult
          }

          if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            continuation.cancel(
              CancellationException("Google Drive permission was cancelled.")
            )
            return@registerForActivityResult
          }

          try {
            val authorizationResult =
              Identity.getAuthorizationClient(appContext.applicationContext)
                .getAuthorizationResultFromIntent(result.data)

            continuation.resume(authorizationResult)
          } catch (error: Exception) {
            continuation.resumeWithException(error)
          }
        }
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
          context = MutableContextWrapper(activity),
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

    AsyncFunction("getAccessToken") Coroutine {
      val activity = withContext(Dispatchers.Main) {
        appContext.throwingActivity
      }

      val result = authorizeDriveAccess(activity)

      result.accessToken
        ?: throw IllegalStateException("Google Drive access token is unavailable.")
    }

    AsyncFunction("getAccessTokenSilently") Coroutine {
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

    return suspendCancellableCoroutine { continuation ->
      authorizationContinuation = continuation

      continuation.invokeOnCancellation {
        if (authorizationContinuation === continuation) {
          authorizationContinuation = null
        }
      }

      try {
        val launcher = authorizationLauncher
          ?: throw IllegalStateException("Google authorization launcher is unavailable.")

        launcher.launch(
          IntentSenderRequest.Builder(pendingIntent.intentSender).build()
        )
      } catch (error: Exception) {
        authorizationContinuation = null
        continuation.resumeWithException(error)
      }
    }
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
