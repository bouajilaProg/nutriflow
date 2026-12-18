<?php

declare(strict_types=1);

namespace App\Apps;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\KernelEvents;
use Twig\Environment;

final readonly class UnavailablePage
{
    public function __construct(private Environment $twig) {}

    public function render(string $kind = 'page', ?string $back = null): Response
    {
        [$title, $message] = match ($kind) {
            'recipe' => ['Recette introuvable', 'Cette recette a disparu du menu.'],
            'food' => ['Aliment introuvable', 'On a fouillé le garde-manger. Cet aliment est introuvable.'],
            'account' => ['Compte introuvable', 'Ce compte est introuvable.'],
            'shopping' => ['Liste de courses introuvable', 'Cette liste a disparu du panier.'],
            default => ['Page introuvable', 'On a vérifié le menu. Cette page n’est pas à la carte.'],
        };

        return new Response(
            $this->twig->render('unavailable.html.twig', ['title' => $title, 'message' => $message, 'back' => $back]),
            Response::HTTP_NOT_FOUND,
        );
    }

    #[AsEventListener(event: KernelEvents::EXCEPTION, priority: -64)]
    public function onException(ExceptionEvent $event): void
    {
        if ($event->getThrowable() instanceof NotFoundHttpException && !str_starts_with($event->getRequest()->getPathInfo(), '/api/')) {
            $event->setResponse($this->render());
        }
    }
}
