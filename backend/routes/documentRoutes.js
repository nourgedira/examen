
import { Router } from "express";

import {
  ajouterDocument,
  afficherMesDocuments,
  supprimer,
  motsCles,
  resumeDocument,
  telechargerDocument
} from "../controllers/documentController.js";

import { authMiddleware } from "../middlewares/authMiddleware.js";
import upload from "../middlewares/uploadMiddleware.js";

const router = Router();

// Authentification
router.use(authMiddleware);

// Ajouter un PDF
router.post("/", upload.single("fichier"), ajouterDocument);

// Afficher mes documents
router.get("/", afficherMesDocuments);

// Résumé du document
router.get("/:id/summary", resumeDocument);

// Télécharger / afficher le PDF
router.get("/:id/file", telechargerDocument);

// Mots-clés
router.get("/:id/keywords", motsCles);

// Supprimer
router.delete("/:id", supprimer);

export default router;
