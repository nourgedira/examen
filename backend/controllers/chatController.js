import {
  poserQuestion,
  obtenirHistorique,
  supprimerConversation
} from "../services/chatService.js";

export const demander = async (req, res, next) => {
  try {
    const { question, documentId } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        message: "Veuillez saisir une question."
      });
    }

    const resultat = await poserQuestion({
      question: question.trim(),
      documentId,
      userId: req.user.id || req.user.userId || req.user._id
    });

    return res.status(200).json(resultat);

  } catch (error) {
    next(error);
  }
};

export const historique = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user.userId || req.user._id;

    const conversations = await obtenirHistorique(userId);

    return res.status(200).json({
      conversations
    });

  } catch (error) {
    next(error);
  }
};

export const supprimer = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user.userId || req.user._id;

    await supprimerConversation(req.params.id, userId);

    return res.status(200).json({
      message: "Conversation supprimée avec succès."
    });

  } catch (error) {
    next(error);
  }
};