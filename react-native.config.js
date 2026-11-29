// Meta App Events are wired for Android only (the Meta app has no iOS app yet): keep the Facebook SDK out of the iOS build.
module.exports = {
  dependencies: {
    'react-native-fbsdk-next': { platforms: { ios: null } },
  },
};
