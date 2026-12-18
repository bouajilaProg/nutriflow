<?php

declare(strict_types=1);

namespace App\Apps\NutriAdmin\Controller;

use App\Apps\UnavailablePage;
use App\Modules\Accounts\AccountRepository;
use App\Modules\Shared\WorkspaceStore;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class WorkspaceController extends AbstractController
{
    #[Route('/nutriadmin/{screen}.html', name: 'nutriadmin', requirements: ['screen' => 'index|aliments|aliment-creer|aliment-modifier|ingredients|ingredient-creer|ingredient-modifier|recettes|recette-creer|recette-modifier|utilisateurs|utilisateur'], methods: ['GET'])]
    public function __invoke(string $screen, Request $request, WorkspaceStore $store, AccountRepository $accounts, UnavailablePage $unavailable): Response
    {
        $record = match ($screen) {
            'aliment-modifier', 'ingredient-modifier' => ['foods', 'food', 'chicken', 'aliments'],
            'recette-modifier' => ['recipes', 'recipe', 'couscous', 'recettes'],
            'utilisateur' => ['users', 'account', (string) $this->getUser()->id, 'utilisateurs'],
            default => null,
        };
        if ($record) {
            [$collection, $kind, $fallback, $back] = $record;
            $items = $collection === 'users' ? $accounts->directory() : ($store->read($collection, 0)['value'] ?? []);
            if (!in_array($request->query->getString('id') ?: $fallback, array_column($items, 'id'), true)) {
                return $unavailable->render($kind, $this->generateUrl('nutriadmin', ['screen' => $back]));
            }
        }

        return $this->render('apps/nutriadmin/workspace.html.twig', [
            'create_transition' => in_array($screen, ['aliments', 'aliment-creer', 'ingredients', 'recettes', 'recette-creer'], true),
        ]);
    }
}
