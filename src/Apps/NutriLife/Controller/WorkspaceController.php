<?php

declare(strict_types=1);

namespace App\Apps\NutriLife\Controller;

use App\Apps\UnavailablePage;
use App\Modules\Accounts\Account;
use App\Modules\Recipes\RecipeSection;
use App\Modules\Shared\WorkspaceStore;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class WorkspaceController extends AbstractController
{
    #[Route('/nutrilife/{screen}.html', name: 'nutrilife', requirements: ['screen' => 'index|recettes|recette|planning|journal|courses|liste|objectifs|profil'], methods: ['GET'])]
    public function __invoke(string $screen, Request $request, #[CurrentUser] Account $account, WorkspaceStore $store, RecipeSection $recipes, UnavailablePage $unavailable): Response
    {
        $adminPreview = $screen === 'recette' && $request->query->getString('from') === 'admin';
        if ($adminPreview && !$account->administrator) {
            return $unavailable->render();
        }
        if ($screen === 'recette') {
            $visible = $recipes->present($store->read('recipes', 0)['value'] ?? [], $account);
            if (!in_array($request->query->getString('id') ?: 'couscous', array_column($visible, 'id'), true)) {
                return $unavailable->render('recipe', $this->generateUrl($adminPreview ? 'nutriadmin' : 'nutrilife', ['screen' => 'recettes']));
            }
        }
        if ($screen === 'liste' && $request->query->getString('id') && !$this->isDailyList($request->query->getString('id'))) {
            return $unavailable->render('shopping', $this->generateUrl('nutrilife', ['screen' => 'courses']));
        }

        return $this->render($adminPreview ? 'apps/nutriadmin/workspace.html.twig' : 'apps/nutrilife/workspace.html.twig');
    }

    private function isDailyList(string $id): bool
    {
        return preg_match('/^jour-(\d{4})-(\d{2})-(\d{2})$/D', $id, $date) === 1
            && checkdate((int) $date[2], (int) $date[3], (int) $date[1]);
    }
}
