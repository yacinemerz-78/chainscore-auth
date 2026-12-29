# E-mails de compte (Supabase)

À coller dans Supabase → Authentication → Email Templates, **après** la mise en ligne de la page `/auth/confirm`.

| Modèle Supabase | Fichier | Objet |
|---|---|---|
| Confirm signup | `confirmation.html` | Confirmez votre inscription à MyChainScore |
| Reset password | `recovery.html` | Réinitialisez votre mot de passe MyChainScore |

Si l'adresse du site change, remplacer `https://chainscore-auth.vercel.app` dans les deux fichiers et dans Supabase.
Les anciens liens (`/auth/callback`, `/auth/reset`) continuent de fonctionner.
