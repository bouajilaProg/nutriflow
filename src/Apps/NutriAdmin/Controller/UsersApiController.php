<?php

declare(strict_types=1);

namespace App\Apps\NutriAdmin\Controller;

use App\Modules\Accounts\Account;
use App\Modules\Accounts\AccountRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[IsGranted('ROLE_ADMIN')]
final class UsersApiController extends AbstractController
{
    #[Route('/api/admin/users/{id}', requirements: ['id' => '[1-9]\d*'], methods: ['PATCH'])]
    public function __invoke(int $id, Request $request, #[CurrentUser] Account $account, AccountRepository $accounts): JsonResponse
    {
        if (!$this->isCsrfTokenValid('workspace', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['error' => 'Jeton de sécurité invalide.'], 403);
        }
        try {
            $active = $request->toArray()['active'] ?? null;
        } catch (\InvalidArgumentException|\Symfony\Component\HttpFoundation\Exception\JsonException) {
            $active = null;
        }
        if (!is_bool($active) || $id === $account->id && !$active) {
            return $this->json(['error' => 'Changement de statut invalide.'], 422);
        }
        if (!$accounts->setActive($id, $active)) {
            return $this->json(['error' => 'Compte introuvable.'], 404);
        }

        return $this->json(['active' => $active]);
    }
}
