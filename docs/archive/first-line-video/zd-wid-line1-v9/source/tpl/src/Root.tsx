import { Composition } from "remotion";
import { Feed, FEED_FRAMES } from "./Feed";
import { Full, FULL_FRAMES } from "./Full";
import { Gtm, TOTAL } from "./Gtm";
import { Open1 } from "./Open1";
import { Open2 } from "./Open2";
import { Open3, CUTS as OPEN3_CUTS } from "./Open3";
import { Open8, CUTS as OPEN8_CUTS } from "./Open8";
import { WipeOption } from "./WipeOptions";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Full" component={Full} fps={60} durationInFrames={FULL_FRAMES} width={1920} height={1080} />
    <Composition id="Feed" component={Feed} fps={60} durationInFrames={FEED_FRAMES} width={1080} height={1080} />
    <Composition id="GtmA" component={Gtm} defaultProps={{ version: "A" }} fps={60} durationInFrames={TOTAL} width={1920} height={1080} />
    <Composition id="GtmB" component={Gtm} defaultProps={{ version: "B" }} fps={60} durationInFrames={TOTAL} width={1920} height={1080} />
    <Composition id="GtmC" component={Gtm} defaultProps={{ version: "C" }} fps={60} durationInFrames={TOTAL} width={1920} height={1080} />
    <Composition id="OpenFullP" component={Open1} defaultProps={{ theme: "P", square: false }} fps={60} durationInFrames={TOTAL} width={1920} height={1080} />
    <Composition id="OpenFullK" component={Open1} defaultProps={{ theme: "K", square: false }} fps={60} durationInFrames={TOTAL} width={1920} height={1080} />
    <Composition id="OpenFeedP" component={Open1} defaultProps={{ theme: "P", square: true }} fps={60} durationInFrames={900} width={1080} height={1080} />
    <Composition id="OpenFeedK" component={Open1} defaultProps={{ theme: "K", square: true }} fps={60} durationInFrames={900} width={1080} height={1080} />
    <Composition id="Open2FullP" component={Open2} defaultProps={{ theme: "P", square: false }} fps={60} durationInFrames={1690} width={1920} height={1080} />
    <Composition id="Open2FullK" component={Open2} defaultProps={{ theme: "K", square: false }} fps={60} durationInFrames={1690} width={1920} height={1080} />
    <Composition id="Open2FeedP" component={Open2} defaultProps={{ theme: "P", square: true }} fps={60} durationInFrames={900} width={1080} height={1080} />
    <Composition id="Open2FeedK" component={Open2} defaultProps={{ theme: "K", square: true }} fps={60} durationInFrames={900} width={1080} height={1080} />
    <Composition id="Open3FullP" component={Open3} defaultProps={{ theme: "P", square: false }} fps={60} durationInFrames={OPEN3_CUTS.full[OPEN3_CUTS.full.length - 1]} width={1920} height={1080} />
    <Composition id="Open8FullP" component={Open8} defaultProps={{ theme: "P", square: false }} fps={60} durationInFrames={OPEN8_CUTS.full[OPEN8_CUTS.full.length - 1]} width={1920} height={1080} />
    <Composition id="Open8FullK" component={Open8} defaultProps={{ theme: "K", square: false }} fps={60} durationInFrames={OPEN8_CUTS.full[OPEN8_CUTS.full.length - 1]} width={1920} height={1080} />
    <Composition id="Open8FeedP" component={Open8} defaultProps={{ theme: "P", square: true }} fps={60} durationInFrames={OPEN8_CUTS.feed[OPEN8_CUTS.feed.length - 1]} width={1080} height={1080} />
    <Composition id="Open8FeedK" component={Open8} defaultProps={{ theme: "K", square: true }} fps={60} durationInFrames={OPEN8_CUTS.feed[OPEN8_CUTS.feed.length - 1]} width={1080} height={1080} />
    <Composition id="Open3FullK" component={Open3} defaultProps={{ theme: "K", square: false }} fps={60} durationInFrames={OPEN3_CUTS.full[OPEN3_CUTS.full.length - 1]} width={1920} height={1080} />
    <Composition id="Open3FeedP" component={Open3} defaultProps={{ theme: "P", square: true }} fps={60} durationInFrames={OPEN3_CUTS.feed[OPEN3_CUTS.feed.length - 1]} width={1080} height={1080} />
    <Composition id="Open3FeedK" component={Open3} defaultProps={{ theme: "K", square: true }} fps={60} durationInFrames={OPEN3_CUTS.feed[OPEN3_CUTS.feed.length - 1]} width={1080} height={1080} />
    <Composition id="WipeAPrime" component={WipeOption} defaultProps={{ option: "A-prime" }} fps={60} durationInFrames={240} width={1920} height={1080} />
    <Composition id="WipeD" component={WipeOption} defaultProps={{ option: "D" }} fps={60} durationInFrames={240} width={1920} height={1080} />
  </>
);
