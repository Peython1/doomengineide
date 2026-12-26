
import { supabase } from '@/integrations/supabase/client';

export interface Project {
  id?: string;
  user_id?: string;
  name: string;
  description?: string;
  content: Record<string, string>; // arquivo principal e arquivo suporte: { "main.lua": "código aqui" }
  created_at?: string;
  updated_at?: string;
}

function cleanProject(project: Project): Project | null {
  const name = typeof project.name === 'string' ? project.name.trim().slice(0, 120) : '';
  if (!name) return null;
  const description = typeof project.description === 'string' ? project.description.slice(0, 500) : '';
  const entries = Object.entries(project.content ?? {});
  if (entries.length > 50) return null;
  const content: Record<string, string> = {}; let total = 0;
  for (const [file, text] of entries) {
    if (!/^[A-Za-z0-9._-]{1,80}$/.test(file) || file.includes('..')) return null;
    if (typeof text !== 'string' || text.length > 200000) return null;
    total += text.length; if (total > 1000000) return null;
    content[file] = text;
  }
  return { ...project, name, description, content };
}

export class ProjectService {
  /**
   * Cria um novo projeto
   */
  async createProject(project: Project): Promise<Project | null> {
    const clean = cleanProject(project);
    if (!clean) return null;
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return null;
      
      const { data, error } = await supabase
        .from('projects')
        .insert({
          user_id: user.user.id,
          name: clean.name,
          description: clean.description || '',
          content: clean.content
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as Project;
    } catch (error) {
      return null;
    }
  }
  
  /**
   * Atualiza um projeto existente
   */
  async updateProject(project: Project): Promise<Project | null> {
    const clean = cleanProject(project);
    if (!clean) return null;
    try {
      if (!project.id) return null;
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return null;

      const { data, error } = await supabase
        .from('projects')
        .update({
          name: clean.name,
          description: project.description,
          content: clean.content,
          updated_at: new Date().toISOString()
        })
        .eq('id', project.id)
        .eq('user_id', user.user.id)
        .select()
        .single();
      
      if (error) throw error;
      return data as Project;
    } catch (error) {
      return null;
    }
  }
  
  /**
   * Obtém todos os projetos do usuário atual
   */
  async getUserProjects(): Promise<Project[]> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return [];
      
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.user.id)
        .order('updated_at', { ascending: false }).limit(100);
      
      if (error) throw error;
      return data as Project[];
    } catch (error) {
      return [];
    }
  }
  
  /**
   * Obtém um projeto pelo ID
   */
  async getProject(id: string): Promise<Project | null> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return null;
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.user.id)
        .single();
      
      if (error) throw error;
      return data as Project;
    } catch (error) {
      return null;
    }
  }
  
  /**
   * Exclui um projeto
   */
  async deleteProject(id: string): Promise<boolean> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return false;
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', id)
        .eq('user_id', user.user.id);
      
      if (error) throw error;
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Cria um projeto padrão para novos usuários
   */
  async createDefaultProject(): Promise<Project | null> {
    const defaultCode = `--[[ DoomEngine - Exemplo ]]

-- Configuração inicial
function love.load()
  player = {
    x = 400,
    y = 300,
    speed = 200,
    img = nil
  }
end

-- Atualização lógica do jogo
function love.update(dt)
  -- Controles de movimento
  if love.keyboard.isDown("right") then
    player.x = player.x + player.speed * dt
  end
  
  if love.keyboard.isDown("left") then
    player.x = player.x - player.speed * dt
  end
  
  if love.keyboard.isDown("down") then
    player.y = player.y + player.speed * dt
  end
  
  if love.keyboard.isDown("up") then
    player.y = player.y - player.speed * dt
  end
end

-- Renderização do jogo
function love.draw()
  love.graphics.setColor(1, 1, 1)
  
  -- Desenhar o jogador
  love.graphics.circle("fill", player.x, player.y, 20)
  
  -- Informações de debug
  love.graphics.setColor(1, 1, 0)
  love.graphics.print("Posição: " .. player.x .. ", " .. player.y, 10, 10)
end`;

    return this.createProject({
      name: "Meu Primeiro Jogo",
      description: "Um projeto de exemplo criado automaticamente",
      content: {
        "main.lua": defaultCode
      }
    });
  }
}

export const projectService = new ProjectService();
