<?php

declare(strict_types=1);

namespace App\Modules\Accounts;

use App\Apps\UnavailablePage;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Core\Exception\AccessDeniedException;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Http\Authorization\AccessDeniedHandlerInterface;
use Symfony\Component\Security\Http\EntryPoint\AuthenticationEntryPointInterface;

final readonly class AuthenticationResponses implements AuthenticationEntryPointInterface, AccessDeniedHandlerInterface
{
    public function __construct(private UrlGeneratorInterface $urls, private UnavailablePage $unavailable) {}

    public function start(Request $request, ?AuthenticationException $authException = null): Response
    {
        if (str_starts_with($request->getPathInfo(), '/api/')) {
            return new JsonResponse(['error' => 'Connexion requise.'], Response::HTTP_UNAUTHORIZED);
        }

        return new RedirectResponse($this->urls->generate('login'));
    }

    public function handle(Request $request, AccessDeniedException $accessDeniedException): Response
    {
        return str_starts_with($request->getPathInfo(), '/api/')
            ? new JsonResponse(['error' => 'Accès refusé.'], Response::HTTP_FORBIDDEN)
            : $this->unavailable->render();
    }
}
