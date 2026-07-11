interface NotesEntitlementsLike {
  freeSubject?: string | null;
  purchasedSubjects?: string[];
  allNotesUnlocked?: boolean;
}

export function hasNotesAccess(
  entitlements: NotesEntitlementsLike | null | undefined,
  subject: string
): boolean {
  if (!entitlements) return false;
  if (entitlements.allNotesUnlocked) return true;
  if (entitlements.freeSubject === subject) return true;
  if (entitlements.purchasedSubjects?.includes(subject)) return true;
  return false;
}
