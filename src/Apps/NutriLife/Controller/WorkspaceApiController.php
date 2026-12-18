<?php

declare(strict_types=1);

namespace App\Apps\NutriLife\Controller;

use App\Modules\Accounts\Account;
use App\Modules\Shared\InvalidPayload;
use App\Modules\Shared\WorkspaceSections;
use App\Modules\Shared\WorkspaceStore;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Exception\JsonException;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

final class WorkspaceApiController extends AbstractController
{
    #[Route('/api/workspace', name: 'api_workspace', methods: ['GET'])]
    public function read(#[CurrentUser] Account $account, WorkspaceSections $sections, CsrfTokenManagerInterface $csrf): JsonResponse
    {
        return $this->json(['sections' => $sections->snapshot($account), 'csrfToken' => $csrf->getToken('workspace')->getValue()]);
    }

    #[Route('/api/workspace/{name}', name: 'api_workspace_update', requirements: ['name' => '[a-z]+'], methods: ['PUT'])]
    public function write(string $name, Request $request, #[CurrentUser] Account $account, WorkspaceSections $sections, WorkspaceStore $store): JsonResponse
    {
        if (!$this->isCsrfTokenValid('workspace', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['error' => 'Jeton de sécurité invalide.'], 403);
        }

        $section = $sections->find($name);
        if (!$section || !$section->canWrite($account)) {
            return $this->json(['error' => 'Section indisponible.'], $section ? 403 : 404);
        }

        try {
            $body = $request->toArray();
            if (!array_key_exists('value', $body) || !is_int($body['revision'] ?? null) || $body['revision'] < 0) {
                throw new InvalidPayload('Révision ou valeur manquante.');
            }
            $value = $section->validate($body['value'], $account);
        } catch (JsonException) {
            return $this->json(['error' => 'Requête JSON invalide.'], 422);
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['error' => $exception->getMessage()], 422);
        }

        if (!$store->write($name, $section->owner($account), $value, $body['revision'])) {
            return $this->json(['error' => 'Les données ont changé dans un autre onglet. Rechargez la page.'], 409);
        }

        return $this->json(['revision' => $body['revision'] + 1]);
    }
}
