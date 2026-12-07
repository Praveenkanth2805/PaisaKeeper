
const defaultBuildArchs = [
  "armeabi-v7a",
  "arm64-v8a",
  "x86",
  "x86_64",
];

module.exports = ({ config }) => {
  const buildArchs = process.env.PAISA_BUILD_ARCHS
    ? process.env.PAISA_BUILD_ARCHS.split(",").map((arch) => arch.trim())
    : defaultBuildArchs;

  const plugins = (config.plugins || []).filter((plugin) => {
    const pluginName = Array.isArray(plugin) ? plugin[0] : plugin;
    return pluginName !== "expo-build-properties";
  });

  return {
    ...config,
    plugins: [
      ...plugins,
      [
        "expo-build-properties",
        {
          android: {
            buildArchs,
          },
        },
      ],
    ],
  };
};
