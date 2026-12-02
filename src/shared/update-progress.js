// Shared display-only progress, without punctuation so each surface keeps its style.
// Machine names are the captured hc machine inventory names (the user's display
// aliases), never SSH targets or the currently selected Settings machine.
// Stock App 0.1.18 has only "Updating… your terminals keep running." and no
// named remote formatter; this wording is the person's explicitly approved pattern.
export function updateProgress(component, machine = null) {
  const remote = typeof machine === 'string' && machine.trim() === machine && machine.length > 0
    && machine.length <= 200 && !/[\x00-\x1f\x7f]/.test(machine);
  return `Updating ${component}${remote ? ` on ${machine}` : ''}`;
}
