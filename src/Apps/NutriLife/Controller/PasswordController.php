<?php

declare(strict_types=1);

namespace App\Apps\NutriLife\Controller;

use App\Modules\Accounts\Account;
use App\Modules\Accounts\AccountRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpFoundation\Exception\JsonException;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

final class PasswordController extends AbstractController
{
    #[Route('/api/account/password', methods: ['POST'])]
    public function __invoke(Request $request, #[CurrentUser] Account $account, UserPasswordHasherInterface $hasher, AccountRepository $accounts, Security $security): JsonResponse
    {
        if (!$this->isCsrfTokenValid('workspace', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['error' => 'Jeton de sécurité invalide.'], 403);
        }
        try {
            $body = $request->toArray();
        } catch (JsonException|\InvalidArgumentException) {
            return $this->json(['error' => 'Requête invalide.'], 422);
        }
        $current = $body['current'] ?? null;
        $password = $body['password'] ?? null;
        if (!is_string($current) || strlen($current) > 4096 || !is_string($password) || strlen($password) < 8
            || strlen($password) > 72 || str_contains($password, "\0") || $password !== ($body['confirmation'] ?? null)
            || !$hasher->isPasswordValid($account, $current)) {
            return $this->json(['error' => 'Les mots de passe sont invalides.'], 422);
        }

        $accounts->changePassword($account->id, $hasher->hashPassword($account, $password));
        $security->login($accounts->loadUserByIdentifier($account->email), 'form_login');

        return $this->json(['updated' => true]);
    }
}
