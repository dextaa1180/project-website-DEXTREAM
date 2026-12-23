import type { AnimeSource } from "../../src/web/source.js";

const poster = "https://example.test/poster.jpg";

const genre = {
  title: "Action",
  genreId: "action",
  otakudesuUrl: "https://example.test/genres/action/",
};

const ongoingText = {
  title: "Contoh Ongoing",
  animeId: "contoh-ongoing",
  otakudesuUrl: "https://example.test/anime/contoh-ongoing/",
};

const completedText = {
  title: "Contoh Selesai",
  animeId: "contoh-selesai",
  otakudesuUrl: "https://example.test/anime/contoh-selesai/",
};

const ongoingCard = {
  ...ongoingText,
  poster,
  episodes: "5",
  releaseDay: "Senin",
  latestReleaseDate: "21 Des",
};

const completedCard = {
  ...completedText,
  poster,
  episodes: "12",
  score: "8.50",
  lastReleaseDate: "20 Des",
};

const episode = (n: number) => ({
  title: String(n),
  episodeId: `contoh-ep-${n}`,
  otakudesuUrl: `https://example.test/episode/contoh-ep-${n}/`,
});

const urlList = [{ title: "Contoh Host", url: "https://example.test/file.mp4" }];

const pagination = () => ({
  currentPage: 1,
  prevPage: null,
  hasPrevPage: false,
  nextPage: 2,
  hasNextPage: true,
  totalPages: 2,
});

export function fakeSource(overrides: Partial<AnimeSource> = {}): AnimeSource {
  return {
    async banners() {
      return [];
    },

    async home() {
      return {
        ongoing: {
          otakudesuUrl: "https://example.test/ongoing-anime/",
          animeList: [ongoingCard],
        },
        completed: {
          otakudesuUrl: "https://example.test/complete-anime/",
          animeList: [completedCard],
        },
      };
    },

    async schedule() {
      return [{ title: "Senin", animeList: [ongoingText] }];
    },

    async allAnimes() {
      return [{ startWith: "C", animeList: [ongoingText] }];
    },

    async genres() {
      return [genre];
    },

    async ongoing() {
      return { animeList: [ongoingCard], pagination: pagination() };
    },

    async completed() {
      return { animeList: [completedCard], pagination: pagination() };
    },

    async byGenre() {
      return {
        animeList: [
          {
            ...completedText,
            poster,
            studios: "Contoh Studio",
            score: "8.50",
            episodes: "12",
            season: "Fall 2026",
            synopsis: { paragraphList: ["Sinopsis contoh."] },
            genreList: [genre],
          },
        ],
        pagination: pagination(),
      };
    },

    async search() {
      return [{ ...ongoingText, poster, status: "Ongoing", score: "8.00", genreList: [genre] }];
    },

    async anime() {
      return {
        title: "Contoh Ongoing",
        japanese: "サンプル",
        score: "8.00",
        producers: "Contoh Producer",
        type: "TV",
        status: "Ongoing",
        episodes: "12",
        duration: "24 Menit",
        aired: "Okt 5, 2026",
        studios: "Contoh Studio",
        poster,
        synopsis: { paragraphList: ["Sinopsis contoh."] },
        batch: {
          title: "Contoh Ongoing Batch",
          batchId: "contoh-batch",
          otakudesuUrl: "https://example.test/batch/contoh-batch/",
        },
        genreList: [genre],
        episodeList: [episode(1)],
        recommendedAnimeList: [{ ...completedText, poster }],
      };
    },

    async episode() {
      return {
        title: "Contoh Ongoing Episode 1",
        animeId: "contoh-ongoing",
        releaseTime: "8:00 PM",
        defaultStreamingUrl: "https://example.test/player/1",
        hasPrevEpisode: true,
        prevEpisode: { ...episode(0), title: "Prev" },
        hasNextEpisode: true,
        nextEpisode: { ...episode(2), title: "Next" },
        server: {
          qualityList: [
            { title: "720p", serverList: [{ title: "Contoh Server", serverId: "contoh-server" }] },
          ],
        },
        download: { qualityList: [{ title: "Mp4 720p", size: "150 MB", urlList }] },
        info: {
          credit: "Contoh Credit",
          encoder: "Contoh Encoder",
          duration: "24 Menit",
          type: "TV",
          genreList: [genre],
          episodeList: [episode(1)],
        },
      };
    },

    async batch() {
      return {
        title: "Contoh Ongoing Batch",
        animeId: "contoh-ongoing",
        poster,
        japanese: "サンプル",
        type: "TV",
        score: "8.00",
        episodes: "12",
        duration: "24 Menit",
        studios: "Contoh Studio",
        producers: "Contoh Producer",
        aired: "Okt 5, 2026",
        credit: "Contoh Credit",
        download: {
          formatList: [
            {
              title: "Contoh Ongoing Batch",
              qualityList: [{ title: "720p", size: "1.5 GB", urlList }],
            },
          ],
        },
        genreList: [genre],
      };
    },

    ...overrides,
  };
}
