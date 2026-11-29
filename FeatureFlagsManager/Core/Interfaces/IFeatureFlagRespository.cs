using Core.DTOs;
using System;
using System.Collections.Generic;
using System.Text;

namespace Core.Interfaces
{
    public interface IFlagRespository
    {
        IEnumerable<FlagResponseDto> GetAll();
        FlagResponseDto? Get(string key);
        void Create(CreateFlagDto dto);
        void Update(UpdateFlagDTO dto);
        bool Delete(string key);
    }
}
