module.exports = function (api) {
  api.cache(true);

  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "@tamagui/babel-plugin",
        {
          components: ["tamagui", "@tamagui/lucide-icons"],
          config: "./tamagui.build.config.cjs"
        }
      ]
    ]
  };
};
