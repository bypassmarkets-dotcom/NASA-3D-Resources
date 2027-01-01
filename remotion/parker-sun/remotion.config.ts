/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
Config.setChromiumOpenGlRenderer("angle");
Config.setCodec("h264");
Config.setCrf(17);
Config.setJpegQuality(95);
// Software-rendered WebGL can need this long to load and draw the first rover frame
Config.setDelayRenderTimeoutInMilliseconds(120000);
