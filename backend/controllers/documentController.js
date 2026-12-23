
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { extraireMotsCles } from "../services/motsClesService.js";
import * as documentModel from "../models/documentModel.js";
import { AppError } from "../utils/appError.js";
import { extraireTextePDF } from "../services/pdfService.js";

const dossierUploads = fileURLToPath(
    new URL("../uploads/", import.meta.url)
);

// ========================================
// Vérifier que le document appartient
// à l'utilisateur connecté
// ========================================

async function documentDeLUtilisateur(req) {
    const id = Number(req.params.id);

    const document = Number.isInteger(id)
        && await documentModel.trouverDocument(
            id,
            req.utilisateur.id
        );

    if (!document) {
        throw new AppError("Document introuvable", 404);
    }

    return document;
}

// ========================================
// Ajouter un document PDF
// ========================================

export async function ajouterDocument(req, res) {
    if (!req.file) {
        throw new AppError("Veuillez sélectionner un fichier PDF", 400);
    }

    const titre = req.body.titre?.trim();

    if (!titre || titre.length < 2) {
        throw new AppError(
            "Le titre doit contenir au moins 2 caractères",
            400
        );
    }

    try {
        const resultatPDF = await extraireTextePDF(
            req.file.filename
        );

        const document = await documentModel.creerDocument({
            titre,
            nomFichier: req.file.originalname,
            cheminFichier: req.file.filename,
            tailleOctets: req.file.size,
            proprietaireId: req.utilisateur.id
        });

        const documentMisAJour =
            await documentModel.modifierNombrePages(
                document.id,
                resultatPDF.nombrePages
            );

        res.status(201).json({
            message: "PDF ajouté et analysé avec succès",
            document: documentMisAJour,
            texteExtrait: resultatPDF.texte
        });

    } catch (error) {
        await fs.unlink(
            path.join(dossierUploads, req.file.filename)
        ).catch(() => {});

        throw error;
    }
}

// ========================================
// Afficher mes documents
// ========================================

export async function afficherMesDocuments(req, res) {
    const documents =
        await documentModel.trouverDocumentsParUtilisateur(
            req.utilisateur.id
        );

    res.json({
        nombre: documents.length,
        documents
    });
}

// ========================================
// Résumé du document
// ========================================

export async function resumeDocument(req, res) {
    const document = await documentDeLUtilisateur(req);

    const resultatPDF = await extraireTextePDF(
        document.chemin_fichier
    );

    if (!resultatPDF.texte?.trim()) {
        throw new AppError(
            "Aucun texte exploitable dans ce PDF",
            422
        );
    }

    // Le résumé IA sera connecté au service FastAPI/RAG.
    // Ne pas présenter le texte extrait comme un résumé IA.

    res.json({
        documentId: document.id,
        titre: document.titre,
        texte: resultatPDF.texte,
        nombrePages: resultatPDF.nombrePages,
        message: "Texte extrait avec succès"
    });
}

// ========================================
// Afficher / télécharger le PDF
// ========================================

export async function telechargerDocument(req, res) {
    const document = await documentDeLUtilisateur(req);

    const chemin = path.resolve(
        dossierUploads,
        document.chemin_fichier
    );

    try {
        await fs.access(chemin);
    } catch {
        throw new AppError("Fichier PDF introuvable", 404);
    }

    res.type("application/pdf");

    res.setHeader(
        "Content-Disposition",
        `inline; filename*=UTF-8''${encodeURIComponent(document.nom_fichier)}`
    );

    res.sendFile(chemin);
}

// ========================================
// Supprimer un document
// ========================================

export async function supprimer(req, res) {
    const document = await documentDeLUtilisateur(req);

    await documentModel.supprimerDocument(
        document.id,
        req.utilisateur.id
    );

    await fs.unlink(
        path.join(dossierUploads, document.chemin_fichier)
    ).catch(() => {});

    res.json({
        message: "Document supprimé avec succès"
    });
}

// ========================================
// Extraire les mots-clés
// ========================================

export async function motsCles(req, res) {
    const document = await documentDeLUtilisateur(req);

    const { pages } = await extraireTextePDF(
        document.chemin_fichier
    );

    res.json({
        keywords: extraireMotsCles(pages)
    });
}
