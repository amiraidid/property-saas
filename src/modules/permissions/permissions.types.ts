export interface Permissions {
  id?: string;
  name: string;
  action: action;
}

export type action = `${string}:${string}`;
