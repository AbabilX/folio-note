export interface AgentLink {
  id: string;
  name: string;
  program: string;
  installed: boolean;
  connected: boolean;
  server_name: string;
  mcp_path: string;
  command: string;
  rules_file: string | null;
  config_file: string | null;
}
