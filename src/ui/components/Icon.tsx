const PATHS = {
  sound: 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21',
  retry: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  cross: 'M6 6l12 12M18 6L6 18',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.01',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 11v5M12 8v.01',
  today: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4',
  book: 'M12 6c-2-1.5-5-2-8-1.500v13c3-.5 6 0 8 1.500c2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500v13',
  exam: 'M7 3h10v18H7zM10 8h4M10 12h4M10 16h2',
  me: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8M4 21c.5-4 4-6 8-6s7.500 2 8 6',
  next: 'M9 5l7 7-7 7',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
}
export type IconName = keyof typeof PATHS
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
