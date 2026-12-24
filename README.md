# Solicitações de ponto · SEMEP / AMG

App de solicitações de ponto (troca de turno, compensação, abono, hora extra, trabalho externo, falta, substituição, agendamentos da Saúde, advertências e corte de gift/prêmio).

- Site estático publicado pelo **GitHub Pages**.
- Login, dados e anexos ficam no **Supabase** (protegidos por login e aprovação da proprietária).
- Nenhum dado de colaborador fica neste repositório: a base da SRA e o cadastro da OPE estão no banco.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` | o app |
| `claude-shim.js` | login e ligação com o Supabase |
| `config.js` | **endereço e chave pública do Supabase** (único arquivo a preencher) |
| `manifest.webmanifest`, `icone*` | atalho / instalação no celular |
| `ope-modelo.b64.txt`, `ope-logo.jpeg` | modelo da OPE |
| `.nojekyll` | faz o GitHub Pages publicar os arquivos como estão |

Para atualizar o app: substitua o `index.html` (e os outros arquivos que vierem na atualização) pelo botão **Add file → Upload files** e clique em **Commit changes**. O site atualiza sozinho em 1 a 2 minutos.
