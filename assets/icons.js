const paths = {
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
  flag: '<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  board:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16M5 8h2m4 0h2m4 0h2"/>',
  book: '<path d="M12 6C9 3 5 4 2 4v14c4 0 7-1 10 2 3-3 6-2 10-2V4c-3 0-7-1-10 2v14"/>',
  notes:
    '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M8 3v18m3-13h6m-6 4h6"/>',
  flask: '<path d="M9 3h6m-5 0v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3m-7 12h10"/>',
  folder: '<path d="M3 7V5h7l2 3h9v12H3z"/>',
  branch:
    '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="6" r="2"/><path d="M6 7v10m0-3c8 0 12-1 12-6"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 14h6m-6 3h5"/>',
  present: '<path d="M3 4h18M5 4v12h14V4M12 16v5m0-3-4 3m4-3 4 3"/>',
  drive:
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v13c0 4 16 4 16 0V5M4 11c0 4 16 4 16 0"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3q4 1 3 6"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  gear: '<path d="m4 6 8-4 8 4v12l-8 4-8-4zM4 6l8 5 8-5m-8 5v11"/>',
  wave: '<path d="M2 12h4l3-7 4 14 3-9 2 2h4"/>',
  scan: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M3 12h18"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 3v3m6-3v3m3 3h3m-3 6h3m-6 3v3m-6-3v3m-6-6h3m-3-6h3"/>',
  radio:
    '<circle cx="12" cy="12" r="2"/><path d="M8 7a7 7 0 0 0 0 10m8-10a7 7 0 0 1 0 10M5 4a11 11 0 0 0 0 16M19 4a11 11 0 0 1 0 16"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 7-2 7-7 3 3-7z"/>',
  external: '<path d="M14 3h7v7m0-7L11 13M9 5H4v15h15v-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  pen: '<path d="m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4"/>',
  shield:
    '<path d="m12 2 8 4v6q0 6-8 10-8-4-8-10V6z"/><path d="m8 12 3 3 5-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m14 14 6 6"/>',
};
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[name] || paths.file) +
    "</svg>"
  );
}
