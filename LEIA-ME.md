# Meu Controle Financeiro

Demonstração web responsiva para registrar entradas e saídas, consultar lançamentos e acompanhar o resumo do mês.

## Executar localmente

Abra `index.html` no navegador ou sirva a pasta como conteúdo estático, por exemplo:

```sh
python3 -m http.server 8000
```

Depois, acesse `http://localhost:8000`.

## Uso da demonstração

- Os valores do resumo são calculados somente a partir dos lançamentos informados no navegador.
- A lista começa vazia; não há dados financeiros de exemplo.
- Os lançamentos podem ser adicionados, pesquisados, filtrados por tipo e excluídos.
- Os dados ficam no armazenamento local do navegador e não são enviados a um servidor.
- Apagar os dados do navegador também remove os lançamentos salvos nesta demonstração.

## Publicação na Vercel

Importe o repositório na Vercel e mantenha o preset **Other** sem comando de build. A pasta raiz contém os arquivos estáticos e o `vercel.json` habilita URLs limpas. Também é possível publicar com a CLI:

```sh
vercel
```

## Organização

```text
.
├── assets/
│   ├── app.js
│   └── styles.css
├── index.html
├── LEIA-ME.md
└── vercel.json
```

## Integração futura

A demonstração atual não inclui autenticação nem sincronização em nuvem. A integração futura com Supabase deve usar variáveis de ambiente para a URL e a chave pública do projeto, políticas de acesso por usuário no banco (RLS) e nunca incluir chaves secretas no código do navegador ou no repositório.
