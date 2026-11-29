<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Full site CSV exports use an explicit table/column registry and admin-verified paginated server functions; user-directory exports omit credentials, and product media downloads use the browser's authenticated Storage client to avoid exposing privileged storage access.
- Storage reads (product-images, atendentes-v1-private) are staff-only via RLS; public pages get signed URLs from server fns in src/lib/image-urls.functions.ts, which sign only paths referenced by active products, active hero slides/site_config or active atendentes. Why: no anonymous bulk download of stored files.
