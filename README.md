# ListAnime

Comunidade de animes com catálogo baseado na AniList, páginas próprias de detalhes, listas pessoais, comunidade, notificações e painel administrativo visual integrado ao Supabase.

O ListAnime usa a AniList como fonte de informações dos animes, mas mantém a navegação e as páginas dentro do próprio site. O usuário não é redirecionado para AniList, MyAnimeList ou AniDB ao abrir os detalhes de um anime.

## Estado atual

O projeto está funcional no ambiente local e possui build de produção validado. A integração com o GitHub e a publicação final na Vercel ainda precisam ser feitas manualmente.

As validações mais recentes passaram com sucesso:

```bash
npm run build
node --check js/admin.js
node --check js/notifications.js
node --check js/community.js
node --check js/anime-details.js
git diff --check
```

## Funcionalidades implementadas

### Catálogo de animes

- Consulta de animes pela API GraphQL da AniList.

- Pesquisa por nome.

- Paginação do catálogo.

- Cards com capa, título, quantidade de episódios e nota.

- Links internos para páginas próprias do ListAnime.

- Uso de URLs de imagem validadas.

- Página inicial limitada aos animes da temporada atual.

- Organização separada entre Início, Animes, Minha Lista e Comunidade.

### Página própria de anime

- Rota interna no formato `#anime/<id>`.

- Detalhes carregados pela AniList e exibidos dentro do ListAnime.

- Título, títulos alternativos, sinopse, gêneros, status, formato, episódios, temporada e nota.

- Imagem de capa e informações complementares.

- Trailer quando disponível.

- Relações e personagens.

- Sinopse com opção de expandir e recolher.

- Overrides administrativos para título, sinopse, destaque na página inicial e coleção.

- Nenhum redirecionamento para sites externos de anime.

### Temporada atual

- A página inicial mostra apenas animes da temporada atual.

- Os dados são carregados automaticamente pela AniList.

- Destaques definidos pelo painel podem aparecer antes dos demais animes.

- A seção de catálogo permanece separada da página inicial.

### Minha Lista

- Usuários autenticados podem adicionar animes.

- Status disponíveis incluem assistindo, concluído, planejado, pausado e abandonado.

- Edição da nota pessoal.

- Controle de episódios assistidos.

- Remoção de animes da lista.

- A lista aparece somente na seção Minha Lista.

- A administração possui uma visão somente leitura das listas pessoais.

### Autenticação e perfil

- Integração com Supabase Auth.

- Controle de sessão no frontend.

- Perfil de usuário.

- Avatar armazenado no Storage.

- Proteção das ações que exigem usuário autenticado.

- Verificação administrativa por `public.is_admin()`.

- Verificação de proprietário por `public.is_admin_owner()`.

- Nenhuma chave `service_role` é usada no frontend.

### Comunidade pública

- Criação de publicações.

- Comentários em publicações.

- Curtidas.

- Feed separado da página inicial.

- Filtro de publicações e comentários ocultos.

- Ordenação por publicações fixadas, destacadas e recentes.

- Selos visuais para publicações fixadas e destacadas.

- Denúncia de publicações e comentários.

- Bloqueio de publicação, comentário e denúncia para usuários restritos.

- Bloqueio de interações para usuários suspensos.

- Conteúdo moderado é filtrado por funções do banco.

### Moderação e denúncias

- Denúncias de publicações e comentários.

- Motivos configurados para spam, assédio, discurso de ódio, conteúdo sexual, spoiler, desinformação e outros.

- Fila administrativa de denúncias.

- Filtros por status.

- Status disponíveis: pendente, em análise, resolvida e descartada.

- Ocultação direta do alvo denunciado.

- Registro das decisões em auditoria.

- IDs dos alvos são armazenados como texto nas tabelas de moderação para evitar dependência do tipo atual das tabelas existentes.

### Notificações

- Central pública de notificações.

- Contador de notificações não lidas.

- Marcação individual como lida.

- Marcação de todas como lidas.

- Envio administrativo individual.

- Histórico administrativo.

- Notificações automáticas para curtidas, comentários, denúncias e alterações de status da conta.

- Tipos suportados incluem `like`, `comment`, `mention`, `report_update`, `moderation` e `system`.

### Notícias e artigos

A seção de Notícias foi integrada ao ListAnime e possui páginas próprias para os artigos.

Funcionalidades públicas:

- Seção pública `#noticias`.

- Listagem de artigos publicados.

- Pesquisa por título, resumo e conteúdo.

- Carregamento progressivo em blocos de 30 artigos.

- Botão para carregar mais notícias.

- Página interna no formato `#noticia/<slug>`.

- Título, data, capa, resumo e conteúdo completo.

- Tempo estimado de leitura.

- Seção de outras notícias publicadas.

- Botão de compartilhamento nativo.

- Fallback para copiar o link quando o compartilhamento nativo não estiver disponível.

- Título dinâmico da aba do navegador.

- Description dinâmica.

- Open Graph com título, descrição, tipo e imagem.

- Twitter Card com título, descrição e imagem.

- JSON-LD do tipo `Article`.

- Conteúdo do artigo inserido como texto seguro.

Funcionalidades administrativas:

- Criação de rascunhos.

- Publicação de artigos.

- Arquivamento de artigos.

- Edição visual de artigos existentes.

- Alteração rápida de status.

- Upload opcional de capa pelo Storage.

- Pesquisa por título, slug ou resumo.

- Filtro por rascunhos, publicados e arquivados.

- Pré-visualização antes de salvar.

- Auditoria de criação, edição e alteração de status.

- Preservação da capa existente quando uma nova capa não é enviada.

### CMS visual

- Edição do nome do site.

- Edição das cores principais.

- Edição da identidade visual.

- Upload de logo e outros assets pelo Storage.

- Edição visual do hero da página inicial.

- Edição do rodapé.

- Edição dos títulos de catálogo, Minha Lista e Comunidade.

- Título SEO.

- Meta description.

- Auditoria das alterações de conteúdo.

### Painel administrativo

O painel é modular e possui as seguintes seções:

- Visão geral.

- Usuários.

- Animes.

- Comunidade.

- Moderação e denúncias.

- Listas pessoais.

- Notificações.

- Conteúdo.

- Analytics.

- Segurança.

- Logs e auditoria.

- Cargos e permissões.

- Configurações.

Recursos gerais do painel:

- Renderização visual sem edição manual de código pelo administrador.

- Controle de acesso administrativo.

- Verificação de sessão.

- Verificação de proprietário.

- Registro de alterações.

- Filtros por ação, entidade e período.

- Exportação de logs em CSV.

- Indicadores agregados de usuários, publicações, comentários, listas, denúncias, notificações, auditoria, animes personalizados e conteúdo.

- Proteção contra exposição de segredos no frontend.

### Controle de usuários

- Status ativo.

- Status restrito.

- Status suspenso.

- Motivo da moderação.

- Prazo de suspensão.

- Auditoria da alteração.

- Usuários suspensos não interagem na Comunidade.

- Usuários restritos podem visualizar e curtir, mas não publicar, comentar ou denunciar.

- A tabela de moderação não altera diretamente `profiles` nem `auth.users`.

## Arquitetura do projeto

```
listanime/
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── js/
│   ├── admin.js
│   ├── anime-details.js
│   ├── anime-list.js
│   ├── auth.js
│   ├── community.js
│   ├── main.js
│   ├── notifications.js
│   ├── profile-page.js
│   ├── profile.js
│   ├── site-settings.js
│   └── supabase.js
└── *.sql
```

### Arquivos principais

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura pública, CSS global, rotas por hash, catálogo, temporada, Notícias e integração inicial dos módulos. |
| `js/supabase.js` | Cliente Supabase usado pelo frontend. |
| `js/anime-list.js` | Operações da Minha Lista e acesso aos registros pessoais. |
| `js/anime-details.js` | Carregamento e renderização das páginas próprias de anime. |
| `js/community.js` | Publicações, comentários, curtidas, denúncias e bloqueios por status. |
| `js/notifications.js` | Central pública de notificações. |
| `js/admin.js` | Painel administrativo, CMS, usuários, moderação, artigos, analytics e auditoria. |
| `js/auth.js` | Fluxos de autenticação e sessão. |
| `js/profile.js` | Dados e operações do perfil. |
| `js/profile-page.js` | Página visual do perfil. |
| `js/site-settings.js` | Aplicação das configurações visuais e editoriais do site. |
| `js/main.js` | Inicialização geral legada do projeto. |

## Rotas públicas por hash

| Rota | Página |
| --- | --- |
| `#inicio` | Página inicial com temporada atual. |
| `#catalogo` | Catálogo e pesquisa de animes. |
| `#minhaLista` | Lista pessoal do usuário. |
| `#comunidade` | Feed público da comunidade. |
| `#notificacoes` | Central pública de notificações. |
| `#noticias` | Lista pública de notícias. |
| `#noticia/<slug>` | Página própria de um artigo publicado. |
| `#anime/<id>` | Página própria de um anime da AniList. |
| `#admin` | Painel administrativo para usuários autorizados. |

## Banco de dados e Supabase

O projeto usa Supabase para autenticação, banco de dados, Storage, políticas RLS, funções, triggers e auditoria.

### Tabelas utilizadas

As tabelas existentes ou adicionadas ao projeto incluem:

- `admin_users`

- `admin_roles`

- `admin_role_permissions`

- `admin_audit_logs`

- `site_settings`

- `site_content`

- `site_articles`

- `anime_overrides`

- `anime_list`

- `community_post_moderation`

- `community_comment_moderation`

- `community_reports`

- `notifications`

- `user_moderation`

- `posts`

- `comments`

- `post_likes`

- `profiles`

As tabelas `posts`, `comments`, `post_likes`, `profiles` e `anime_list` já existiam ou pertencem à estrutura principal do projeto. As migrações administrativas foram feitas para adicionar recursos sem recriar essas tabelas existentes.

### Funções principais

- `public.is_admin()` verifica se o usuário atual possui acesso administrativo.

- `public.is_admin_owner()` verifica se o usuário atual é proprietário.

- `public.is_community_post_visible(text)` determina se uma publicação pode ser exibida.

- `public.is_community_comment_visible(text)` determina se um comentário pode ser exibido.

- `public.set_site_articles_updated_at()` atualiza datas e define `published_at` ao publicar um artigo.

- `public.set_site_content_updated_at()` atualiza o conteúdo editorial.

- `public.set_user_moderation_updated_at()` atualiza o status de moderação de usuários.

- `public.set_community_reports_updated_at()` atualiza a fila de denúncias.

### RLS e permissões

- Conteúdo público publicado pode ser lido anonimamente.

- Artigos em rascunho ou arquivados ficam disponíveis apenas para administradores.

- Apenas administradores podem criar ou editar artigos.

- Apenas o proprietário pode alterar cargos e permissões administrativas.

- Usuários só leem suas próprias notificações, salvo administradores.

- Usuários podem marcar suas próprias notificações como lidas.

- Usuários autenticados podem criar denúncias vinculadas ao próprio `auth.uid()`.

- Usuários podem consultar suas próprias denúncias.

- Administradores podem consultar e atualizar a fila completa.

- Usuários podem consultar o próprio status de moderação.

- Operações administrativas passam pelas políticas do Supabase.

## Migrações SQL

Os arquivos SQL ficam na raiz do projeto.

| Arquivo | Finalidade |
| --- | --- |
| `admin-anime-overrides.sql` | Overrides editoriais e destaques de animes. |
| `admin-audit-logs.sql` | Logs de auditoria administrativa. |
| `admin-lists-read.sql` | Leitura administrativa da Minha Lista. |
| `admin-roles.sql` | Cargos, permissões e proprietário administrativo. |
| `community-comment-moderation.sql` | Moderação de comentários. |
| `community-comment-visibility.sql` | Visibilidade pública de comentários. |
| `community-moderation.sql` | Moderação de publicações. |
| `community-reports.sql` | Fila de denúncias. |
| `community-visibility.sql` | Visibilidade pública de publicações. |
| `notifications.sql` | Estrutura da central de notificações. |
| `notifications-community-events.sql` | Eventos automáticos da comunidade. |
| `notifications-moderation-events.sql` | Eventos automáticos de moderação. |
| `site-articles.sql` | CMS de notícias e artigos. |
| `site-content.sql` | Textos editáveis do site. |
| `user-moderation.sql` | Status, restrições e suspensões de usuários. |

### Ordem recomendada para uma instalação nova

1. Estrutura base do projeto e tabelas existentes.

1. `admin-roles.sql`.

1. `admin-anime-overrides.sql`.

1. `admin-audit-logs.sql`.

1. `community-moderation.sql`.

1. `community-visibility.sql`.

1. `community-comment-moderation.sql`.

1. `community-comment-visibility.sql`.

1. `community-reports.sql`.

1. `notifications.sql`.

1. `notifications-community-events.sql`.

1. `notifications-moderation-events.sql`.

1. `admin-lists-read.sql`.

1. `site-content.sql`.

1. `user-moderation.sql`.

1. `site-articles.sql`.

Execute cada migração no SQL Editor do Supabase e valide o resultado antes de depender do recurso correspondente no frontend. Não execute migrações sem verificar as tabelas e funções existentes no projeto.

Depois de criar os cargos, defina o proprietário usando o UUID real do usuário. Não use valores como `dev` no campo `user_id` quando a coluna for UUID.

## Storage

O bucket usado pelo CMS é `site-assets`.

Assets suportados:

- JPG.

- PNG.

- WebP.

- SVG.

O frontend aplica limite de 2 MB por arquivo. Os uploads são usados para logos, banners e capas de artigos.

O upload é feito pela função `uploadAsset` em `js/admin.js`. O frontend usa apenas o cliente público do Supabase. A `service_role` não deve ser colocada no código do navegador.

## Instalação local

### Requisitos

- Node.js.

- npm.

- Projeto Supabase configurado.

- Projeto AniList acessível pela API GraphQL.

### Instalação

```bash
git clone https://github.com/absolutesub/listanime.git
cd listanime
npm install
```

Configure as credenciais públicas usadas por `js/supabase.js` conforme o ambiente do projeto. Nunca coloque chaves secretas ou `service_role` no frontend.

### Desenvolvimento

```bash
npm run dev
```

Para permitir acesso externo ao servidor de desenvolvimento:

```bash
npm run dev -- --host 0.0.0.0
```

### Build de produção

```bash
npm run build
```

O Vite gera a saída na pasta `dist/`.

### Verificações manuais

```bash
node --check js/admin.js
node --check js/notifications.js
node --check js/community.js
node --check js/anime-details.js
git diff --check
```

## Publicação na Vercel

1. Confirme que o build passa localmente.

1. Confirme que as variáveis públicas do Supabase estão configuradas na Vercel.

1. Conecte o repositório do GitHub à Vercel.

1. Configure o comando de build como `npm run build`.

1. Configure a pasta de saída como `dist` quando necessário.

1. Execute o deploy.

1. Teste as rotas `#inicio`, `#catalogo`, `#noticias`, `#noticia/<slug>`, `#anime/<id>` e `#admin`.

1. Confirme as políticas RLS no projeto Supabase usado pela produção.

O roteamento atual usa hashes. O servidor precisa entregar o `index.html` para a rota inicial do frontend.

## Segurança

- Não expor `service_role`.

- Não colocar segredos em `index.html` ou em módulos públicos.

- Usar RLS em todas as tabelas administrativas.

- Validar acesso com `is_admin()` no banco.

- Usar `is_admin_owner()` para alterações de cargos.

- Manter auditoria para alterações administrativas.

- Validar uploads por tipo e tamanho.

- Validar URLs externas de imagem.

- Inserir conteúdo editorial como texto seguro no frontend.

- Não confiar apenas no bloqueio visual do painel; as políticas do Supabase são a camada de autorização.

## Regras funcionais preservadas

- A página inicial mostra somente a temporada atual.

- Minha Lista aparece somente na própria seção.

- Comunidade permanece separada da página inicial.

- Animes da AniList possuem páginas próprias dentro do ListAnime.

- Notícias possuem páginas próprias dentro do ListAnime.

- O painel administrativo é visual.

- Alterações de conteúdo não exigem editar código.

- Migrações novas não devem recriar tabelas existentes sem verificar dependências.

- Toda migração necessária deve ser explicada antes da execução.

## Próxima etapa do projeto

O módulo de Notícias e artigos está validado no ambiente local. A próxima etapa operacional é preparar o conjunto de arquivos para commit e publicar no GitHub/Vercel.

Antes do deploy de produção:

- Revisar os arquivos não versionados.

- Confirmar quais migrações já foram executadas no Supabase.

- Conferir as variáveis públicas de produção.

- Testar autenticação e acesso administrativo no domínio final.

- Testar upload do Storage.

- Testar criação, edição, publicação e pré-visualização de artigos.

- Testar comunidade, denúncias, notificações e moderação.

- Confirmar que nenhum segredo foi incluído no commit.
