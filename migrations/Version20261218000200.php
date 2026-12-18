<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261218000200 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Store independent, versioned application sections';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE workspace_section (owner_id INT NOT NULL, section VARCHAR(32) NOT NULL, payload JSON NOT NULL, revision INT NOT NULL, PRIMARY KEY (owner_id, section)) DEFAULT CHARACTER SET utf8mb4');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE workspace_section');
    }
}
