<?php

declare(strict_types=1);

namespace App\Apps\NutriLife\Controller;

use App\Modules\Nutrition\GoalsSection;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

final class NutritionController extends AbstractController
{
    #[Route('/api/nutrition/targets', methods: ['GET'])]
    public function targets(Request $request): JsonResponse
    {
        $objective = $request->query->getString('objective');
        if (!in_array($objective, ['Perdre du poids', 'Maintenir mon poids', 'Prendre du poids'], true)) {
            return $this->json(['error' => 'Objectif invalide.'], 422);
        }

        return $this->json(GoalsSection::targets($objective));
    }
}
