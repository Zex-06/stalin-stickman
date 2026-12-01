// Satu komposisi per film: Joseph Stalin 3D stickman (9:16, 1080x1920, 30 fps).
import React from "react";
import { Composition } from "remotion";
import { FilmShort, FILM_FRAMES, FILM_W, FILM_H } from "./videos/stalin/Film";

export const RemotionRoot: React.FC = () => (
  <Composition id="Film" component={FilmShort} durationInFrames={FILM_FRAMES} fps={30} width={FILM_W} height={FILM_H} />
);
