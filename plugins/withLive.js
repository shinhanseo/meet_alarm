const { withPodfile } = require("expo/config-plugins");
module.exports = config => withPodfile(config, mod => {
  const setup = "require_relative '../plugins/live/setup'";
  if (!mod.modResults.contents.includes(setup)) {
    mod.modResults.contents = setup + "\n" + mod.modResults.contents;
  }
  return mod;
});
