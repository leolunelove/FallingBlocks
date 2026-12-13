const paths = {
  trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H3v1a5 5 0 0 0 5 5m9-6h4v1a5 5 0 0 1-5 5m-4 2v5m-4 1h8",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 9q2.6 3 0 6m3-9q5 6 0 12",
  muted: "M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5",
  settings: "M10 2h4l.8 2.5 2 .9 2.4-1.1 2.1 3.6-2 1.9v4.4l2 1.9-2.1 3.6-2.4-1.1-2 .9L14 22h-4l-.8-2.5-2-.9-2.4 1.1-2.1-3.6 2-1.9V9.8l-2-1.9 2.1-3.6 2.4 1.1 2-.9zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.7 2.5Q12 12.5 12 14m0 3h.01",
  updates: "M3 10a9.2 9.2 0 1 1 .7 6M3 5v5h5m4-3v5l3 2",
  endless: "M12 12C8 6 6 7 5 7.3 0 9 1 17 6 17c4 0 8-10 12-10 5 0 6 8 1 9.7-1 .3-3 1.3-7-4.7Z",
  sprint: "M4 21V4q4-2 8 0t8 0v10q-4 2-8 0t-8 0",
  play: "M6 4.7q0-2 2-1l12 7.3q1.6 1 0 2L8 20.3q-2 1-2-1Z",
  pause: "M8 5v14m8-14v14",
  menu: "M3 8h18M3 16h18",
  replay: "M3 10a9 9 0 1 1 1 7M3 4v6h6",
  swap: "M3 8h17l-4-4M21 16H4l4 4",
  upload: "M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
  details: "M4 19v-6m7 6V4m7 15V9",
  check: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.7 12l3 3 5.6-6",
  right: "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6 6 18",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={name === "play" ? "currentColor" : "none"}
    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={name === "pause" ? 3 : 1.8}>
    <path d={paths[name]} />
  </svg>;
}
