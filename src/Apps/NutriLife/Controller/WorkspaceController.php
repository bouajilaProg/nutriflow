<?php

declare(strict_types=1);

namespace App\Apps\NutriLife\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class WorkspaceController extends AbstractController
{
    #[Route('/nutrilife/{screen}.html', name: 'nutrilife', requirements: ['screen' => 'index|recettes|recette|planning|journal|courses|liste|objectifs|profil'], methods: ['GET'])]
    public function __invoke(string $screen, Request $request): Response
    {
        $adminPreview = $screen === 'recette' && $request->query->getString('from') === 'admin' && $this->isGranted('ROLE_ADMIN');

        return $this->render($adminPreview ? 'apps/nutriadmin/workspace.html.twig' : 'apps/nutrilife/workspace.html.twig');
    }
}
