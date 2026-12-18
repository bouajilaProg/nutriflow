<?php

declare(strict_types=1);

namespace App\Apps\PublicSite\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class HomeController extends AbstractController
{
    #[Route('/', name: 'home', methods: ['GET'])]
    #[Route('/index.html', name: 'home_legacy', methods: ['GET'])]
    public function __invoke(): Response
    {
        if ($this->isGranted('ROLE_ADMIN')) {
            return $this->redirectToRoute('workspace_entry');
        }

        return $this->render('apps/public_site/home.html.twig');
    }
}
