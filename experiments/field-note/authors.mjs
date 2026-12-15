// Fixed identities for the two local roles. No sign-in or identity proof.
export const ada = 'https://ada.example/profile#me';
export const ben = 'https://ben.example/profile#me';

export function authorName(id) {
  if (id === ada) {
    return 'Ada';
  }
  return id === ben ? 'Ben' : 'Unknown';
}

export function validAuthor(id) {
  return id === undefined || id === ada || id === ben;
}
