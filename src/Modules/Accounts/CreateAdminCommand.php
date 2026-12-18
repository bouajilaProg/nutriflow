<?php

declare(strict_types=1);

namespace App\Modules\Accounts;

use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\PasswordHasher\Hasher\PasswordHasherFactoryInterface;

#[AsCommand(name: 'app:create-admin', description: 'Create a NutriAdmin account')]
final class CreateAdminCommand extends Command
{
    public function __construct(private readonly AccountRepository $accounts, private readonly PasswordHasherFactoryInterface $hashers)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addArgument('email', InputArgument::REQUIRED)->addArgument('name', InputArgument::REQUIRED);
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $email = (string) $input->getArgument('email');
        $name = trim((string) $input->getArgument('name'));
        $password = $io->askHidden('Mot de passe');
        if (!$name || mb_strlen($name) > 80 || strlen($email) > 180 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || !is_string($password) || strlen($password) < 8 || strlen($password) > 72 || str_contains($password, "\0")) {
            $io->error('Nom, e-mail ou mot de passe invalide.');

            return self::INVALID;
        }

        $this->accounts->create($name, $email, $this->hashers->getPasswordHasher(Account::class)->hash($password), true);
        $io->success('Compte administrateur créé.');

        return self::SUCCESS;
    }
}
