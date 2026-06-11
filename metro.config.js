const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);

const config = {
  resolver: {
    blockList: [
      // Android build outputs
      /android\/build\/.*/,

      // C++ / NDK builds
      /\.cxx\/.*/,

      // Codegen folders (safe catch-all)
      /node_modules.*android\/build\/generated\/source\/codegen.*/,
      /node_modules.*build\/generated\/source\/codegen.*/,
    ],
  },
};

module.exports = mergeConfig(defaultConfig, config);