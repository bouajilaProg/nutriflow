<?php

declare(strict_types=1);

namespace App\Modules\Recipes;

use App\Modules\Accounts\Account;
use App\Modules\FoodCatalogue\FoodSection;
use App\Modules\Shared\WorkspaceStore;
use Doctrine\DBAL\Connection;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

#[AsCommand(name: 'app:load-demo-catalogue', description: 'Load prototype foods and recipes into an empty catalogue')]
final class LoadDemoCatalogueCommand extends Command
{
    public function __construct(
        private readonly FoodSection $foods,
        private readonly RecipeSection $recipes,
        private readonly WorkspaceStore $store,
        private readonly Connection $connection,
        #[Autowire('%kernel.project_dir%/fixtures/catalogue.json')] private readonly string $fixture,
    ) {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $data = json_decode(file_get_contents($this->fixture), true, flags: JSON_THROW_ON_ERROR);
        $actor = new Account(0, 'fixtures@example.invalid', 'Fixtures', '', true);

        try {
            $this->connection->transactional(function () use ($data, $actor): void {
                if (!$this->store->write('foods', 0, $this->foods->validate($data['foods'], $actor), 0)
                    || !$this->store->write('recipes', 0, $this->recipes->validate($data['recipes'], $actor), 0)) {
                    throw new \RuntimeException('Le catalogue existe déjà.');
                }
            });
        } catch (\RuntimeException $exception) {
            $output->writeln($exception->getMessage());

            return self::FAILURE;
        }

        $output->writeln('Catalogue de démonstration chargé.');

        return self::SUCCESS;
    }
}
