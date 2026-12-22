import missingTracks from './assets/missing-tracks.jpg';

/** My music, newest first: what is on my Spotify and Apple Music pages. */
export interface Release {
  id: string;
  title: string;
  type: 'EP' | 'Sencillo';
  year: number;
  cover: string;
  /** Larger cover for the sheet. */
  coverLarge: string;
  note?: string;
  /** Shorter name for the small cover, when the title is too long for it. */
  shortTitle?: string;
  /** The same song released twice: one cover in the grid, and the sheet switches between them. */
  version?: { song: string; label: string };
  spotify?: string;
  apple: string;
}

/** Spotify serves each cover at 300 and 640 pixels. */
const art = (id: string) => ({
  cover: `https://i.scdn.co/image/ab67616d00001e02${id}`,
  coverLarge: `https://i.scdn.co/image/ab67616d0000b273${id}`,
});
const spotify = (id: string) => `https://open.spotify.com/album/${id}`;
const apple = (path: string) => `https://music.apple.com/us/album/${path}`;

export const releases: Release[] = [
  {
    id: 'missing-tracks', title: 'Missing Tracks', type: 'EP', year: 2026, cover: missingTracks, coverLarge: missingTracks,
    note: 'Mi EP más nuevo, con seis canciones. Entre ellas, I Just Want to Dance, Scared of this life y No Word.',
    spotify: spotify('4an8iSUuVqzQM0mb698zRm'), apple: apple('missing-tracks-ep/6800731328'),
  },
  {
    id: 'cyber-cat', title: 'Cyber Cat', type: 'Sencillo', year: 2026, ...art('6c6c129a6e4d117c8c221f0f'),
    note: 'La misma pista en dos versiones: nightcore y slowed & reverb.',
    version: { song: 'cyber-cat', label: 'Nightcore y slowed' },
    spotify: spotify('0BAKwlvx1wdTExO10enXeD'), apple: apple('cyber-cat-single/1867439166'),
  },
  {
    id: 'scared-of-this-life', title: 'Scared of this life', type: 'Sencillo', year: 2026, ...art('96e5940d8abadd93ae5fb366'),
    note: 'La misma canción en dos versiones: nightcore y slowed & reverb.',
    version: { song: 'scared-of-this-life', label: 'Nightcore y slowed' },
    spotify: spotify('7u0dGT2Ul5Tx6aEkIGVKJ0'), apple: apple('scared-of-this-life-single/1867551451'),
  },
  {
    id: 'scared-of-this-life-2025', title: 'Scared of this life', type: 'Sencillo', year: 2025, ...art('9d2730bdc0d1d3f0defe1b4b'),
    note: 'La versión original.',
    version: { song: 'scared-of-this-life', label: 'Original' },
    spotify: spotify('288awvdyhJbq6tVZt9J0gU'), apple: apple('scared-of-this-life-single/1817947847'),
  },
  {
    id: 'pls-come-back-2-me', title: 'Pls come back 2 me', type: 'Sencillo', year: 2025, ...art('69ea29a99fe15d1e5afaa5d1'),
    note: 'Con Mauuuuu.',
    spotify: spotify('2WiRXNU41CsH9P5EDRShbb'), apple: apple('pls-come-back-2-me-single/1789417741'),
  },
  {
    id: 'alone-inside', title: 'Alone inside', type: 'Sencillo', year: 2025, ...art('ec976a52bcfeee9ad4fee349'),
    spotify: spotify('3jwOUaReE4nUUbjOBbFvka'), apple: apple('alone-inside-single/1819876167'),
  },
  {
    id: 'please-dont-turn-me-off', title: "Please don't turn me off", type: 'Sencillo', year: 2025, ...art('115a9c5ad37aa27257c77487'),
    spotify: spotify('4Mqvc3pG8WRBXtuRLTmwhL'), apple: apple('please-dont-turn-me-off-single/1817874391'),
  },
  {
    id: 'cyber-cat-2025', title: 'Cyber cat', type: 'Sencillo', year: 2025, ...art('3afa8af131dcf549412ddc2f'),
    note: 'La versión original.',
    version: { song: 'cyber-cat', label: 'Original' },
    spotify: spotify('5RVnJTTBw3Mo7y9k80MfDX'), apple: apple('cyber-cat-single/1864066490'),
  },
  {
    id: 'on-space', title: 'On Space', type: 'Sencillo', year: 2024, ...art('b364cb3aa2f5e6ce0bdac0a7'),
    spotify: spotify('1dPKnr1I7zNS768XbhyPKa'), apple: apple('on-space-single/1784665075'),
  },
  {
    id: 'flyout-ost', title: 'FlyOut (Original Game Soundtrack)', shortTitle: 'Fly Out OST', type: 'Sencillo', year: 2024, ...art('0a19c74b0f92479ef3ab906a'),
    note: 'Las tres piezas que compuse para mi videojuego Fly Out: Happy Place, Flowers y Menu.',
    spotify: spotify('4hQHl8mXhw9KlhpUxAaq7Z'), apple: apple('flyout-original-game-soundtrack-single/1784439097'),
  },
  {
    id: 'hardstrike-arena', title: 'Hardstrike Arena', type: 'Sencillo', year: 2024,
    cover: '/assets/Fight.webp', coverLarge: '/assets/Fight.webp',
    apple: apple('hardstrike-arena-single/1787554979'),
  },
];

export const versionsOf = (release: Release) =>
  release.version ? releases.filter(other => other.version?.song === release.version?.song) : [];

/** One entry per song: the newest release of each, with how many versions it has. */
export const songs = releases
  .map(release => ({ release, versions: versionsOf(release) }))
  .filter(({ release, versions }) => !versions.length || versions[0] === release);
