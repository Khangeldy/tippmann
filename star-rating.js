export function getStarsForAmmo(ammoRemaining) {
  if (ammoRemaining >= 150) return 3
  if (ammoRemaining <= 10) return 1
  return 2
}
