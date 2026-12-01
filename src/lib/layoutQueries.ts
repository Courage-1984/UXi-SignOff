/**
 * When the builder is a fixed, full-screen app with panes that scroll on their own (otherwise the
 * page scrolls normally, as on phones). Keep in step with the `shell`, `split` and `stack`
 * variants in index.css.
 */
export const SPLIT_QUERY =
  '(min-width: 768px) and (orientation: landscape) and (min-height: 500px), (min-width: 1101px) and (min-height: 500px)'
export const STACK_QUERY =
  '(min-width: 600px) and (max-width: 1100px) and (orientation: portrait) and (min-height: 700px)'
export const SHELL_QUERY = `${SPLIT_QUERY}, ${STACK_QUERY}`
