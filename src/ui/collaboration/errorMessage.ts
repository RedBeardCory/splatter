/** A message suitable for showing to the user from anything thrown while connecting. */
export function connectionErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'The connection could not be made.'
}
