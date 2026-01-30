export enum DocumentStatus {
  Processing = 'processing',
  Completed = 'completed',
  Failed = 'failed',
}

export enum HumanizationLevel {
  Grammaire = 'grammaire',
  Style = 'style',
  Academique = 'academique',
}

export enum Language {
  Fr = 'fr',
  En = 'en',
}

export enum Theme {
  Light = 'light',
  Dark = 'dark',
}

export enum PlanType {
  Free = 'free',
  Pro = 'pro',
  Premium = 'premium',
}

export enum IconName {
  Dashboard = 'dashboard',
  Document = 'document',
  User = 'user',
  Settings = 'settings',
  Billing = 'billing',
  Usage = 'usage',
  Text = 'text',
  Speed = 'speed',
  Mail = 'mail',
  Menu = 'menu',
  Attachment = 'attachment',
  Style = 'style',
  Search = 'search',
  Robot = 'robot',
  Sparkles = 'sparkles',
  Rocket = 'rocket',
}

export const toPlanType = (value?: string | null): PlanType => {
  switch (value) {
    case PlanType.Free:
    case PlanType.Pro:
    case PlanType.Premium:
      return value;
    default:
      return PlanType.Free;
  }
};

export const toDocumentStatus = (value?: string | null): DocumentStatus => {
  switch (value) {
    case DocumentStatus.Processing:
    case DocumentStatus.Completed:
    case DocumentStatus.Failed:
      return value;
    default:
      return DocumentStatus.Processing;
  }
};
