using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Web.Migrations
{
    /// <inheritdoc />
    public partial class WeeklyGames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Entries_MatchId_MemberId",
                table: "Entries");

            migrationBuilder.AddColumn<bool>(
                name: "Reminder",
                table: "Notices",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "Skill",
                table: "Members",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "CostCents",
                table: "Matches",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "NextWeek",
                table: "Matches",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "SeriesId",
                table: "Matches",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Week",
                table: "Matches",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "Guest",
                table: "Entries",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "GuestName",
                table: "Entries",
                type: "nvarchar(45)",
                maxLength: 45,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PaidCents",
                table: "Entries",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "X",
                table: "Entries",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Y",
                table: "Entries",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Matches_SeriesId_Week",
                table: "Matches",
                columns: new[] { "SeriesId", "Week" },
                unique: true,
                filter: "[SeriesId] IS NOT NULL AND [Week] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Entries_MatchId_MemberId_Guest",
                table: "Entries",
                columns: new[] { "MatchId", "MemberId", "Guest" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Matches_Matches_SeriesId",
                table: "Matches",
                column: "SeriesId",
                principalTable: "Matches",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Matches_Matches_SeriesId",
                table: "Matches");

            migrationBuilder.DropIndex(
                name: "IX_Matches_SeriesId_Week",
                table: "Matches");

            migrationBuilder.DropIndex(
                name: "IX_Entries_MatchId_MemberId_Guest",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "Reminder",
                table: "Notices");

            migrationBuilder.DropColumn(
                name: "Skill",
                table: "Members");

            migrationBuilder.DropColumn(
                name: "CostCents",
                table: "Matches");

            migrationBuilder.DropColumn(
                name: "NextWeek",
                table: "Matches");

            migrationBuilder.DropColumn(
                name: "SeriesId",
                table: "Matches");

            migrationBuilder.DropColumn(
                name: "Week",
                table: "Matches");

            migrationBuilder.DropColumn(
                name: "Guest",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "GuestName",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "PaidCents",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "X",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "Y",
                table: "Entries");

            migrationBuilder.CreateIndex(
                name: "IX_Entries_MatchId_MemberId",
                table: "Entries",
                columns: new[] { "MatchId", "MemberId" },
                unique: true);
        }
    }
}
