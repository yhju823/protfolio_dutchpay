import type { Person } from "@/types/settlement";

export function getTreasurerOptions(people: Person[], treasurerId: string | null): Person[] {
  const namedPeople = people.filter((person) => person.name.trim().length > 0);
  const currentTreasurer = people.find((person) => person.id === treasurerId);
  if (currentTreasurer && !namedPeople.some((person) => person.id === currentTreasurer.id)) {
    return [...namedPeople, currentTreasurer];
  }
  return namedPeople;
}
