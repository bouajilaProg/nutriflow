<?php

declare(strict_types=1);

namespace App\Apps\NutriAdmin\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class WorkspaceController extends AbstractController
{
    #[Route('/nutriadmin/{screen}.html', name: 'nutriadmin', requirements: ['screen' => 'index|aliments|aliment-creer|aliment-modifier|ingredients|ingredient-creer|ingredient-modifier|recettes|recette-creer|recette-modifier|utilisateurs|utilisateur'], methods: ['GET'])]
    public function __invoke(string $screen): Response
    {
        return $this->render('apps/nutriadmin/workspace.html.twig', [
            'create_transition' => in_array($screen, ['aliments', 'aliment-creer', 'ingredients', 'recettes', 'recette-creer'], true),
        ]);
    }
}
