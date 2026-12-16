# Lavida

Journal personnel en français et darija (alphabet latin). Interface statique, sans serveur applicatif.

## Développement

Avec Node 22, lancer `npm ci`, `npm test`, puis `npm run build`. Servir `dist` sur localhost ou HTTPS. Render Static Site utilise la branche main et publie uniquement dist.

## Données

- Une entrée par date locale. Le journal est chiffré dans localStorage avec AES-GCM, un IV aléatoire par écriture et une clé dérivée par PBKDF2-SHA256 (600 000 itérations). Le mot de passe est indispensable. Aucun service de récupération.
- Les brouillons et modifications des aperçus restent temporaires. Verrouillage après 15 minutes sans interaction. Une sauvegarde chiffrée permet de changer de navigateur. Les exports texte et PDF sont lisibles en clair.
- Appwrite est facultatif. Le projet de Francfort et le bucket lavida sont configurés dans src/cloud.js. Le bucket autorise la création aux comptes connectés, avec lecture et suppression limitées au propriétaire de chaque fichier. Aucune clé administrateur côté client. Les copies distantes sont indépendantes de la suppression locale. Taille par copie limitée à 4,9 Mo.
- Le navigateur contacte les serveurs de distribution de modèles lors de l’activation de l'IA. Le worker WebLLM utilise Qwen2.5 1.5B Instruct via WebGPU. Les passages longs sont traités séparément. La qualité en darija peut varier. Relire le résultat avant export.
- Les comparaisons de moyennes par thème sont descriptives. L'application n'établit aucun diagnostic. Le bilan se prépare en sélectionnant les champs et les jours, sans envoi automatique.

## Vérification manuelle

Avec des données fictives, enregistrer une journée, recharger, déverrouiller, vérifier l'exclusion du récit du bilan par défaut, puis tester le téléchargement et la restauration. Avant une ouverture à grande échelle, vérifier les quotas Appwrite, le comportement intercomptes, les navigateurs mobiles et la performance GPU.
