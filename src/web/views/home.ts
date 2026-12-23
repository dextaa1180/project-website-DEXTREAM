import type * as T from "@interfaces/otakudesu.interface.js";
import { cardGrid, completedCard, ongoingCard, section } from "../components.js";
import { html } from "../html.js";
import { layout } from "../layout.js";

export function homeView({ ongoing, completed }: T.IHome): string {
  return layout({
    title: "Home",
    active: "/",
    body: html`${section("On-Going Anime", cardGrid(ongoing.animeList.map(ongoingCard)), "/ongoing")}
${section("Anime Selesai", cardGrid(completed.animeList.map(completedCard)), "/selesai")}`,
  });
}
