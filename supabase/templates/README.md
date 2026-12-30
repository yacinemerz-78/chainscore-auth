# E-mails de compte (Supabase)

À coller dans Supabase → Authentication → Email Templates, **après** la mise en ligne de la page `/auth/confirm`.

| Modèle Supabase | Corps | Objet |
|---|---|---|
| Confirm signup | `confirmation.html` | `confirmation.subject.txt` |
| Reset password | `recovery.html` | `recovery.subject.txt` |

Chaque modèle contient le français et l'anglais. La langue est celle du compte (`user_metadata.lang`) ; sans langue
enregistrée (comptes créés avant), l'e-mail part en français. Contrôle : `cd tests/templates && go run .`

Si l'adresse du site change, remplacer `https://mychainscore-auth.vercel.app` dans les deux fichiers et dans Supabase.
Les anciens liens (`/auth/callback`, `/auth/reset`) continuent de fonctionner.
