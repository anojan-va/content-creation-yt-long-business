// Remotion settings for the What If finisher (see compose.mjs for the CLI flags it passes per render)
import { Config } from '@remotion/cli/config';
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
