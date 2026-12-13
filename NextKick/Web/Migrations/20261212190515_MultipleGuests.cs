using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Web.Migrations
{
    /// <inheritdoc />
    public partial class MultipleGuests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Entries_MatchId_MemberId_Guest",
                table: "Entries");

            migrationBuilder.CreateIndex(
                name: "IX_Entries_MatchId_MemberId",
                table: "Entries",
                columns: new[] { "MatchId", "MemberId" },
                unique: true,
                filter: "[Guest] = 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Entries_MatchId_MemberId",
                table: "Entries");

            migrationBuilder.CreateIndex(
                name: "IX_Entries_MatchId_MemberId_Guest",
                table: "Entries",
                columns: new[] { "MatchId", "MemberId", "Guest" },
                unique: true);
        }
    }
}
