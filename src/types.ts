export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface MailAccount {
  id: string;
  address: string;
}

export interface MailMessage {
  id: string;
  accountId: string;
  msgid: string;
  from: {
    address: string;
    name: string;
  };
  to: {
    address: string;
    name: string;
  }[];
  subject: string;
  intro: string;
  seen: boolean;
  isDeleted: boolean;
  hasAttachments: boolean;
  size: number;
  downloadUrl: string;
  createdAt: string;
  updatedAt: string;
}
