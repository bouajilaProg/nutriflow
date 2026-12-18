<?php

declare(strict_types=1);

namespace App\Apps\PublicSite\Controller;

use App\Modules\Accounts\Account;
use App\Modules\Accounts\AccountRepository;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\PasswordHasher\Hasher\PasswordHasherFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Authentication\AuthenticationUtils;

final class AccountController extends AbstractController
{
    #[Route('/espace', name: 'workspace_entry', methods: ['GET'])]
    public function workspace(): Response
    {
        return $this->redirectToRoute($this->isGranted('ROLE_ADMIN') ? 'nutriadmin' : 'nutrilife', ['screen' => 'index']);
    }

    #[Route('/connexion.html', name: 'login', methods: ['GET', 'POST'])]
    public function login(AuthenticationUtils $authentication): Response
    {
        if ($this->isGranted('ROLE_ADMIN')) {
            return $this->redirectToRoute('workspace_entry');
        }

        return $this->render('apps/public_site/account.html.twig', [
            'register' => false,
            'email' => $authentication->getLastUsername(),
            'error' => $authentication->getLastAuthenticationError() ? 'La connexion a échoué. Vérifiez vos identifiants.' : null,
        ]);
    }

    #[Route('/inscription.html', name: 'register', methods: ['GET', 'POST'])]
    public function register(Request $request, AccountRepository $accounts, PasswordHasherFactoryInterface $hashers): Response
    {
        $name = trim($request->request->getString('name'));
        $email = trim($request->request->getString('email'));
        $error = null;
        if ($request->isMethod('POST')) {
            $password = $request->request->getString('password');
            if (!$this->isCsrfTokenValid('register', $request->request->getString('_csrf_token'))) {
                throw $this->createAccessDeniedException();
            }
            if (!$name || mb_strlen($name) > 80 || strlen($email) > 180 || !filter_var($email, FILTER_VALIDATE_EMAIL)
                || strlen($password) < 8 || strlen($password) > 72 || str_contains($password, "\0")
                || $password !== $request->request->getString('confirmation')) {
                $error = 'Vérifiez le nom, l’adresse e-mail et le mot de passe.';
            } else {
                try {
                    $accounts->create($name, $email, $hashers->getPasswordHasher(Account::class)->hash($password));

                    return $this->redirectToRoute('login', status: Response::HTTP_SEE_OTHER);
                } catch (UniqueConstraintViolationException) {
                    $error = 'Cette adresse e-mail est déjà utilisée.';
                }
            }
        }

        return $this->render('apps/public_site/account.html.twig', [
            'register' => true, 'name' => $name, 'email' => $email, 'error' => $error,
        ], new Response(status: $error ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK));
    }

    #[Route('/deconnexion', name: 'logout', methods: ['POST'])]
    public function logout(): never
    {
        throw new \LogicException('Handled by Symfony Security.');
    }
}
