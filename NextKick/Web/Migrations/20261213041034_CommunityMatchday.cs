using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Web.Migrations
{
    /// <inheritdoc />
    public partial class CommunityMatchday : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Jersey",
                table: "Squads",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Score",
                table: "Squads",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "Owner",
                table: "Members",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "PendingApproval",
                table: "Members",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "Assists",
                table: "Entries",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "Goals",
                table: "Entries",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "VoteFor",
                table: "Entries",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Members_ClubId",
                table: "Members",
                column: "ClubId",
                unique: true,
                filter: "[Owner] = 1");

            migrationBuilder.AddCheckConstraint(
                name: "ValidRole",
                table: "Members",
                sql: "([Owner]=0 OR ([Admin]=1 AND [Active]=1)) AND ([PendingApproval]=0 OR ([Active]=0 AND [Admin]=0))");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Members_ClubId",
                table: "Members");

            migrationBuilder.DropCheckConstraint(
                name: "ValidRole",
                table: "Members");

            migrationBuilder.DropColumn(
                name: "Jersey",
                table: "Squads");

            migrationBuilder.DropColumn(
                name: "Score",
                table: "Squads");

            migrationBuilder.DropColumn(
                name: "Owner",
                table: "Members");

            migrationBuilder.DropColumn(
                name: "PendingApproval",
                table: "Members");

            migrationBuilder.DropColumn(
                name: "Assists",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "Goals",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "VoteFor",
                table: "Entries");
        }
    }
}
